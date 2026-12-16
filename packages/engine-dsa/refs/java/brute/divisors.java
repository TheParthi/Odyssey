import java.util.*;

class Solution {
    public int[] solve(int n) {
        List<Integer> out = new ArrayList<>();
        for (int i = 1; i <= n; i++) if (n % i == 0) out.add(i);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
