import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

type NewItem = {
  title: string;
  type?: "book" | "movie" | "series" | "game";
  status?: "planned" | "in_progress" | "completed";
  rating?: number;
};

// Creates the items one by one, so the last one is the newest.
async function addItems(...items: NewItem[]): Promise<void> {
  for (const item of items) {
    const res = await agent.post("/media").send({ type: "book", ...item });
    expect(res.status).toBe(201);
  }
}

function titles(res: request.Response): string[] {
  return (res.body as { items: { title: string }[] }).items.map(
    (item) => item.title,
  );
}

// Reads every page of the list and returns the titles in page order.
async function titlesOfAllPages(
  query: string,
  perPage: number,
): Promise<string[]> {
  const result: string[] = [];
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page += 1) {
    const res = await agent.get(
      `/media?${query}&page=${page}&perPage=${perPage}`,
    );
    expect(res.status).toBe(200);
    totalPages = (res.body as { totalPages: number }).totalPages;
    result.push(...titles(res));
  }
  return result;
}

// The 400 body for an invalid value of one query parameter.
function invalidQueryBody(field: string) {
  return {
    message: expect.stringMatching(new RegExp(`^${field}: `)) as unknown,
    errors: { [field]: [expect.any(String)] },
  };
}

describe("GET /media with a rating sort", () => {
  const ratedItems: NewItem[] = [
    { title: "Planned", status: "planned" },
    { title: "Three", status: "completed", rating: 3 },
    { title: "Five", status: "completed", rating: 5 },
    { title: "One", status: "completed", rating: 1 },
    { title: "In progress", status: "in_progress" },
  ];

  it("keeps the newest first order without the sort parameter", async () => {
    await addItems(...ratedItems);

    const res = await agent.get("/media");

    expect(titles(res)).toEqual([
      "In progress",
      "One",
      "Five",
      "Three",
      "Planned",
    ]);
  });

  it("puts the highest rating first with rating_desc", async () => {
    await addItems(...ratedItems);

    const res = await agent.get("/media?sort=rating_desc");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual([
      "Five",
      "Three",
      "One",
      "In progress",
      "Planned",
    ]);
  });

  it("puts the lowest rating first with rating_asc", async () => {
    await addItems(...ratedItems);

    const res = await agent.get("/media?sort=rating_asc");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual([
      "One",
      "Three",
      "Five",
      "In progress",
      "Planned",
    ]);
  });

  it.each(["rating_desc", "rating_asc"])(
    "keeps the same items and totals with %s",
    async (sort) => {
      await addItems(...ratedItems);

      const unsorted = await agent.get("/media?perPage=2");
      const sorted = await agent.get(`/media?sort=${sort}&perPage=2`);

      expect(sorted.body).toMatchObject({ totalItems: 5, totalPages: 3 });
      expect(sorted.body).toMatchObject({
        totalItems: (unsorted.body as { totalItems: number }).totalItems,
        totalPages: (unsorted.body as { totalPages: number }).totalPages,
      });
      expect((await titlesOfAllPages(`sort=${sort}`, 100)).sort()).toEqual(
        (await titlesOfAllPages("", 100)).sort(),
      );
    },
  );

  it.each(["rating_desc", "rating_asc"])(
    "orders items with the same rating, and unrated items, newest first with %s",
    async (sort) => {
      await addItems(
        { title: "Unrated old" },
        { title: "Rated old", status: "completed", rating: 4 },
        { title: "Unrated new" },
        { title: "Rated new", status: "completed", rating: 4 },
      );

      const res = await agent.get(`/media?sort=${sort}`);

      expect(titles(res)).toEqual([
        "Rated new",
        "Rated old",
        "Unrated new",
        "Unrated old",
      ]);
    },
  );

  it("sorts only the items with the requested status", async () => {
    await addItems(...ratedItems);

    const res = await agent.get("/media?status=completed&sort=rating_desc");

    expect(titles(res)).toEqual(["Five", "Three", "One"]);
    expect(res.body).toMatchObject({ totalItems: 3 });
  });

  it.each(["rating_desc", "rating_asc"])(
    "shows each item on exactly one page with %s",
    async (sort) => {
      await addItems(...ratedItems);

      const paged = await titlesOfAllPages(`sort=${sort}`, 2);
      const whole = await titlesOfAllPages(`sort=${sort}`, 100);

      expect(paged).toEqual(whole);
    },
  );

  it.each(["unknown", "", "RATING_DESC"])(
    "rejects the sort value %j like an unknown status",
    async (value) => {
      const res = await agent.get(`/media?sort=${value}`);
      const statusRes = await agent.get("/media?status=unknown");

      expect(res.status).toBe(400);
      expect(res.body).toEqual(invalidQueryBody("sort"));
      expect(statusRes.status).toBe(400);
      expect(statusRes.body).toEqual(invalidQueryBody("status"));
    },
  );

  it("rejects sort sent twice, even with the same value", async () => {
    const res = await agent.get("/media?sort=rating_desc&sort=rating_desc");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
  });

  it.each(["planned", "in_progress"])(
    "orders %s items newest first, as no item has a rating",
    async (status) => {
      await addItems(
        { title: "Old", status: status as NewItem["status"] },
        { title: "New", status: status as NewItem["status"] },
      );

      const res = await agent.get(`/media?status=${status}&sort=rating_asc`);

      expect(res.status).toBe(200);
      expect(titles(res)).toEqual(["New", "Old"]);
    },
  );

  it("sorts a completed item without a rating with the unrated items", async () => {
    await addItems(
      { title: "Completed unrated", status: "completed" },
      { title: "Rated", status: "completed", rating: 2 },
      { title: "Planned", status: "planned" },
    );

    const desc = await agent.get("/media?sort=rating_desc");
    const asc = await agent.get("/media?sort=rating_asc");

    expect(titles(desc)).toEqual(["Rated", "Planned", "Completed unrated"]);
    expect(titles(asc)).toEqual(["Rated", "Planned", "Completed unrated"]);
  });

  it("returns an empty page for an empty list", async () => {
    const res = await agent.get("/media?sort=rating_desc");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });
});

describe("GET /media with a type filter", () => {
  const mixedItems: NewItem[] = [
    { title: "Dune", type: "book", status: "completed", rating: 4 },
    { title: "Alien", type: "movie", status: "planned" },
    { title: "Dark", type: "series", status: "in_progress" },
    { title: "Hades", type: "game", status: "completed", rating: 5 },
    { title: "Emma", type: "book", status: "planned" },
    { title: "Solaris", type: "book", status: "completed", rating: 2 },
  ];

  it("lists items of all types without the type parameter", async () => {
    await addItems(...mixedItems);

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({ totalItems: 6 });
    expect(titles(res).sort()).toEqual(
      mixedItems.map((item) => item.title).sort(),
    );
  });

  it.each([
    ["book", ["Solaris", "Emma", "Dune"]],
    ["movie", ["Alien"]],
    ["series", ["Dark"]],
    ["game", ["Hades"]],
  ])("returns only %s items", async (type, expected) => {
    await addItems(...mixedItems);

    const res = await agent.get(`/media?type=${type}`);

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(expected);
  });

  it("returns only items with both the type and the status", async () => {
    await addItems(...mixedItems);

    const res = await agent.get("/media?type=book&status=completed");

    expect(titles(res)).toEqual(["Solaris", "Dune"]);
    expect(res.body).toMatchObject({ totalItems: 2 });
  });

  it.each([
    ["rating_desc", ["Dune", "Solaris", "Emma"]],
    ["rating_asc", ["Solaris", "Dune", "Emma"]],
  ])("sorts the filtered list with %s", async (sort, expected) => {
    await addItems(...mixedItems);

    const res = await agent.get(`/media?type=book&sort=${sort}`);

    expect(titles(res)).toEqual(expected);
  });

  it("counts only the matching items in the totals", async () => {
    await addItems(...mixedItems);

    const res = await agent.get("/media?type=book&perPage=2");

    expect(res.body).toMatchObject({ totalItems: 3, totalPages: 2 });
  });

  it("shows each matching item on exactly one page", async () => {
    await addItems(...mixedItems);

    const paged = await titlesOfAllPages("type=book", 2);

    expect(paged).toEqual(["Solaris", "Emma", "Dune"]);
  });

  it.each(["Book", "BOOK", "comic", "", "%20book", "book%20"])(
    "rejects the type value %j like an unknown status",
    async (value) => {
      const res = await agent.get(`/media?type=${value}`);
      const statusRes = await agent.get("/media?status=unknown");

      expect(res.status).toBe(400);
      expect(res.body).toEqual(invalidQueryBody("type"));
      expect(statusRes.status).toBe(400);
      expect(statusRes.body).toEqual(invalidQueryBody("status"));
    },
  );

  it("rejects type sent twice, even with the same value", async () => {
    const res = await agent.get("/media?type=book&type=book");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });

  it("returns an empty page when the user has no items of the type", async () => {
    await addItems({ title: "Dune", type: "book" });

    const res = await agent.get("/media?type=game");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("returns an empty page when no item of the type has the status", async () => {
    await addItems({ title: "Dune", type: "book", status: "planned" });

    const res = await agent.get("/media?type=book&status=completed");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], totalItems: 0 });
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
