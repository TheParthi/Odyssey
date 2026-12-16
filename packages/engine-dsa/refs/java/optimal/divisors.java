import java.util.*;

class Solution {
    public int[] solve(int n) {
        List<Integer> small = new ArrayList<>(), large = new ArrayList<>();
        for (long i = 1; i * i <= n; i++) {
            if (n % i == 0) {
                small.add((int) i);
                if (i != n / i) large.add((int) (n / i));
            }
        }
        Collections.reverse(large);
        small.addAll(large);
        return small.stream().mapToInt(Integer::intValue).toArray();
    }
}
