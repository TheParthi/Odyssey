import java.util.*;

class Solution {
    public int[] solve(int n) {
        List<Integer> primes = new ArrayList<>();
        for (int i = 2; i <= n; i++) {
            boolean prime = true;
            for (long j = 2; j * j <= i; j++) if (i % j == 0) { prime = false; break; }
            if (prime) primes.add(i);
        }
        return primes.stream().mapToInt(Integer::intValue).toArray();
    }
}
