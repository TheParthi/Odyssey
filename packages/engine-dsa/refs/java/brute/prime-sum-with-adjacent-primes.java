import java.util.*;

class Solution {
    public boolean solve(int n, int k) {
        List<Integer> primes = new ArrayList<>();
        for (int x = 2; x <= n; x++) {
            boolean prime = true;
            for (int d = 2; d * d <= x; d++) {
                if (x % d == 0) {
                    prime = false;
                    break;
                }
            }
            if (prime) primes.add(x);
        }
        int count = 0;
        for (int i = 0; i + 1 < primes.size(); i++) {
            int s = primes.get(i) + primes.get(i + 1) + 1;
            if (s <= n && primes.contains(s)) count++;
        }
        return count >= k;
    }
}
