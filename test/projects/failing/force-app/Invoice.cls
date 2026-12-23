public class Invoice {
    public static Decimal withVat(Decimal net) {
        return net * 1.25;
    }
}
