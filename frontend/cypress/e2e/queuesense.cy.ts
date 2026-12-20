describe('QueueSense Patient Flow Optimizer', () => {
  it('checks in a patient with appointment code, signs in as staff, calls next, and completes token', () => {
    cy.visit('/');
    cy.contains('QueueSense Patient Flow Optimizer').should('be.visible');
    cy.get('input[name="patientName"]').type('Cypress Patient');
    cy.get('input[name="contactPhone"]').type('+91-98000-88888');
    cy.get('input[name="contactEmail"]').type('cypress@example.com');
    cy.get('input[name="appointmentCode"]').type('APT-410');
    cy.contains('button', 'Issue Queue Token').click();
    cy.contains('Cypress Patient').should('be.visible');
    cy.contains('APT-410').should('be.visible');

    cy.contains('button', 'Sign In as Staff').click();
    cy.contains('button', 'Call Next').first().click();
    cy.contains('IN_SERVICE').should('be.visible');

    cy.contains('button', 'Complete').first().click();
    cy.contains('Recent Notification Dispatch Log').should('be.visible');
    cy.contains('[EMAIL]').should('be.visible');
  });
});
