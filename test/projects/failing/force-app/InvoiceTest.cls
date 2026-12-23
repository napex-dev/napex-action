@IsTest
private class InvoiceTest {
    @IsTest
    static void addsVat() {
        System.assertEquals(125, Invoice.withVat(100));
    }

    @IsTest
    static void expectsTheWrongTotal() {
        System.assertEquals(120, Invoice.withVat(100), 'This test fails on purpose');
    }
}
