import java.util.*;

class Solution {
    public int[] solve(int n) {
        List<Integer> res = new ArrayList<>();
        for (int a = 1; 2 * a * a * a <= n; a++) {
            for (int b = a; a * a * a + b * b * b <= n; b++) {
                int x = a * a * a + b * b * b;
                for (int c = a + 1; 2 * c * c * c <= x; c++) {
                    int d = (int) Math.round(Math.cbrt(x - c * c * c));
                    if (d >= c && c * c * c + d * d * d == x && !res.contains(x)) {
                        res.add(x);
                    }
                }
            }
        }
        Collections.sort(res);
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
