import java.util.*;

class Solution {
    private final Map<Integer, Object[]> inside = new HashMap<>();
    private final Map<String, long[]> routes = new HashMap<>();

    public Solution() {
    }

    public void in_(int a1, String a2, int a3) {
        inside.put(a1, new Object[] { a2, a3 });
    }

    public void out_(int a1, String a2, int a3) {
        Object[] st = inside.remove(a1);
        String key = st[0] + "->" + a2;
        long[] r = routes.computeIfAbsent(key, x -> new long[2]);
        r[0] += a3 - (Integer) st[1];
        r[1]++;
    }

    public double avg(String a1, String a2) {
        long[] r = routes.get(a1 + "->" + a2);
        return (double) r[0] / r[1];
    }
}
