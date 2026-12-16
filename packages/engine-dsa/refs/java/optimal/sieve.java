import java.util.*;

class Solution {
    public int[] solve(int n) {
        boolean[] composite = new boolean[Math.max(n + 1, 0)];
        List<Integer> primes = new ArrayList<>();
        for (int p = 2; p <= n; p++) {
            if (composite[p]) continue;
            primes.add(p);
            for (long m = (long) p * p; m <= n; m += p) composite[(int) m] = true;
        }
        return primes.stream().mapToInt(Integer::intValue).toArray();
    }
}
