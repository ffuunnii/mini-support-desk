/// <reference types="cypress" />

describe("Ticket List Flow", () => {
  beforeEach(() => {
    // Mock the API responses
    cy.intercept("GET", "**/tickets?*", { fixture: "tickets.json" }).as(
      "getTickets",
    );

    // Mock health check endpoint
    cy.intercept("GET", "**/health?", {
      statusCode: 200,
      body: { status: "ok" },
    }).as("getHealth");

    // Visit the base URL
    cy.visit("/tickets");

    // Wait for the API to finish so the table is actually loaded before we start typing
    cy.wait("@getTickets");
  });

  it("allows a user to search and then clear filters", () => {
    // Type in the search box, we use {delay: 0} to make the test run faster.
    cy.get('input[placeholder="Search tickets..."]').type("Database issue", {
      delay: 0,
    });

    // Verify URL contains the query param
    cy.url().should("include", "q=Database");

    // Click the "Clear all filters" text button
    cy.contains("Clear all filters").should("be.visible").click();

    // Verify URL is reset back to clean state
    cy.url().should("not.include", "q=");

    // Verify the input field is empty again
    cy.get('input[placeholder="Search tickets..."]').should("have.value", "");
  });
});
