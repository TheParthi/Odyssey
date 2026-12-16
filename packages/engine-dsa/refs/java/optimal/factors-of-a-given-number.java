import java.util.*;

class Solution {
    public int[] solve(int n) {
        List<Integer> small = new ArrayList<>(), large = new ArrayList<>();
        for (int d = 1; d * d <= n; d++) {
            if (n % d == 0) {
                small.add(d);
                if (d != n / d) large.add(n / d);
            }
        }
        Collections.reverse(large);
        small.addAll(large);
        int[] out = new int[small.size()];
        for (int i = 0; i < out.length; i++) out[i] = small.get(i);
        return out;
    }
}
