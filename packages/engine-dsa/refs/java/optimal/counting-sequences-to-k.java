import java.util.*;

class Solution {
    public int solve(int[] nums, long k) {
        int[][] exps = { {0,0,0}, {0,0,0}, {1,0,0}, {0,1,0}, {2,0,0}, {0,0,1}, {1,1,0} };
        int[] primes = {2, 3, 5};
        int[] target = new int[3];
        long rest = k;
        for (int p = 0; p < 3; p++) while (rest % primes[p] == 0) { rest /= primes[p]; target[p]++; }
        if (rest != 1) return 0;
        Map<List<Integer>, Long> ways = new HashMap<>();
        ways.put(Arrays.asList(0, 0, 0), 1L);
        for (int x : nums) {
            int[] e = exps[x];
            Map<List<Integer>, Long> next = new HashMap<>();
            for (Map.Entry<List<Integer>, Long> en : ways.entrySet()) {
                List<Integer> key = en.getKey();
                for (int s : new int[] {1, -1, 0}) {
                    List<Integer> to = Arrays.asList(key.get(0) + s * e[0], key.get(1) + s * e[1], key.get(2) + s * e[2]);
                    next.merge(to, en.getValue(), Long::sum);
                }
            }
            ways = next;
        }
        return (int) (long) ways.getOrDefault(Arrays.asList(target[0], target[1], target[2]), 0L);
    }
}
