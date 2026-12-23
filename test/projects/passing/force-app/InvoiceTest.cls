@IsTest
private class InvoiceTest {
    @IsTest
    static void addsVat() {
        System.assertEquals(125, Invoice.withVat(100));
    }
}
