import java.util.*;

class Solution {
    private final Map<Integer, Object[]> inside = new HashMap<>();
    private final List<Object[]> trips = new ArrayList<>();

    public Solution() {
    }

    public void in_(int a1, String a2, int a3) {
        inside.put(a1, new Object[] { a2, a3 });
    }

    public void out_(int a1, String a2, int a3) {
        Object[] st = inside.remove(a1);
        trips.add(new Object[] { st[0], a2, a3 - (Integer) st[1] });
    }

    public double avg(String a1, String a2) {
        long total = 0;
        long count = 0;
        for (Object[] trip : trips) {
            if (trip[0].equals(a1) && trip[1].equals(a2)) {
                total += (Integer) trip[2];
                count++;
            }
        }
        return (double) total / count;
    }
}
