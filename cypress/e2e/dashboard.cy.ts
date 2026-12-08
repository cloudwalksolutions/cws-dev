const myApps = {
  apps: [
    {
      name: "shop",
      tenant: "acme",
      page: "https://shop.dev",
      stage: "https://app.shop.dev",
      prod: "https://shop.example",
      tools: [{ role: "repository", kind: "github", name: "acme/shop", url: "https://github.com/acme/shop", clone: "git clone git@github.com:acme/shop.git" }],
    },
    { name: "blog", tenant: "acme", page: "https://blog.dev" },
  ],
};

const shopState = {
  pulls: { open: 3 },
  prod: { up: true, uptime: 0.9991, requests: 12400, serverErrors: 0.002 },
  alerts: { firing: 2, titles: ["Checkout down", "Errors high"] },
};

describe("the developer dashboard", () => {
  beforeEach(() => {
    cy.intercept("GET", "/v1/me/apps", myApps);
    cy.intercept("GET", "/v1/apps/shop/state", shopState);
    cy.intercept("GET", "/v1/apps/blog/state", { statusCode: 502, body: {} });
  });

  it("gives each of your apps a card that opens its page, says how it is doing, and how to clone it", () => {
    cy.visit("/");

    cy.get('[data-testid="app-shop"]').within(() => {
      cy.get('[data-testid="open-app"]').should("have.attr", "href", "https://shop.dev");
      cy.get('[data-testid="clone"]').should("have.text", "git clone git@github.com:acme/shop.git");
      cy.get('[data-testid="pulls"]').should("contain", "3");
      cy.get('[data-testid="prod"]').should("contain", "Up");
      cy.get('[data-testid="uptime"]').should("contain", "99.91%");
      cy.get('[data-testid="requests"]').should("contain", "12K");
      cy.get('[data-testid="errors"]').should("contain", "0.20%");
      cy.get('[data-testid="alerts"]').should("contain", "2");
    });
  });

  it("still opens the page of an app whose state could not be read", () => {
    cy.visit("/");

    cy.get('[data-testid="app-blog"] [data-testid="open-app"]').should("have.attr", "href", "https://blog.dev");
    cy.get('[data-testid="app-shop"] [data-testid="pulls"]').should("exist");
    cy.get('[data-testid="app-blog"] [data-testid="pulls"]').should("not.exist");
  });

  it("says why when the dev gateway turns you away", () => {
    cy.intercept("GET", "/v1/me/apps", { statusCode: 403, body: { error: "forbidden" } });

    cy.visit("/");

    cy.get('[data-testid="gateway-error"]').should("contain", "403");
  });
});
