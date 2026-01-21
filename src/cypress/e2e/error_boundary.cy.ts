describe("Error Boundary", () => {
  it("displays the error UI when the API returns a 500", () => {
    // 1. Force the API to fail
    cy.intercept("GET", "**/tickets?*", {
      statusCode: 500,
      body: { error: "Internal Server Error" },
    }).as("getTicketsFail");

    cy.visit("/tickets");

    // 2. Verify the Error Boundary UI appears
    cy.contains("Something went wrong", { timeout: 10000 }).should(
      "be.visible",
    );
    cy.get("button").contains("Try Again").should("be.visible");

    // 3. Verify we can "recover" (reload)
    cy.contains("Try Again").click();
    cy.url().should("include", "/tickets");
  });
});
