import java.util.*;

class Solution {
    public int[] solve(int n) {
        Map<Long, Integer> ways = new HashMap<>();
        for (long a = 1; 2 * a * a * a <= n; a++) {
            for (long b = a; a * a * a + b * b * b <= n; b++) {
                ways.merge(a * a * a + b * b * b, 1, Integer::sum);
            }
        }
        List<Long> res = new ArrayList<>();
        for (Map.Entry<Long, Integer> e : ways.entrySet()) if (e.getValue() >= 2) res.add(e.getKey());
        Collections.sort(res);
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = (int) (long) res.get(i);
        return out;
    }
}
