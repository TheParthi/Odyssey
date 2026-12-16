import java.util.*;

class Solution {
    private final List<String> names = new ArrayList<>();
    private final List<Integer> times = new ArrayList<>();

    public Solution() {
    }

    public void tweet(String a1, int a2) {
        names.add(a1);
        times.add(a2);
    }

    public int[] count(String a1, String a2, int a3, int a4) {
        int size = a1.equals("minute") ? 60 : a1.equals("hour") ? 3600 : 86400;
        List<Integer> counts = new ArrayList<>();
        for (long from = a3; from <= a4; from += size) {
            long to = Math.min(from + size - 1, a4);
            int c = 0;
            for (int i = 0; i < names.size(); i++) {
                int t = times.get(i);
                if (names.get(i).equals(a2) && t >= from && t <= to) c++;
            }
            counts.add(c);
        }
        int[] out = new int[counts.size()];
        for (int i = 0; i < out.length; i++) out[i] = counts.get(i);
        return out;
    }
}
