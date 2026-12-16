import java.util.*;

class Solution {
    private static class Order {
        int id;
        String type;
        int price;
        boolean active = true;

        Order(int id, String type, int price) {
            this.id = id;
            this.type = type;
            this.price = price;
        }
    }

    private final List<Order> orders = new ArrayList<>();

    public Solution() {
    }

    public void add(int a1, String a2, int a3) {
        orders.add(new Order(a1, a2, a3));
    }

    public int[] get(String a1, int a2) {
        List<Integer> ids = new ArrayList<>();
        for (Order o : orders) {
            if (o.active && o.type.equals(a1) && o.price == a2) {
                ids.add(o.id);
            }
        }
        int[] out = new int[ids.size()];
        for (int i = 0; i < out.length; i++) {
            out[i] = ids.get(i);
        }
        return out;
    }

    public void modify(int a1, int a2) {
        for (Order o : orders) {
            if (o.id == a1) {
                o.price = a2;
            }
        }
    }

    public void cancel(int a1) {
        for (Order o : orders) {
            if (o.id == a1) {
                o.active = false;
            }
        }
    }
}
