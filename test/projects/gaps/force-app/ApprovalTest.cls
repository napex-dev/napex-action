@IsTest
private class ApprovalTest {
    @IsTest
    static void passes() {
        System.assertEquals(2, 1 + 1);
    }

    // Approvals are a Gap in the Napex version that CI pins for this project.
    @IsTest
    static void stopsAtAGap() {
        System.assertEquals(false, Approval.isLocked('001000000000001'));
    }
}
