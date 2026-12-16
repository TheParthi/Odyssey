import java.util.*;

class Solution {
    public int solve(int[] digitSum) {
        List<List<Integer>> lists = new ArrayList<>();
        for (int t : digitSum) {
            List<Integer> allowed = new ArrayList<>();
            for (int v = 0; v <= 5000; v++) {
                int sum = 0;
                for (int q = v; q > 0; q /= 10) sum += q % 10;
                if (sum == t) allowed.add(v);
            }
            lists.add(allowed);
        }
        return (int) (place(lists, 0, 0) % 1000000007L);
    }

    private long place(List<List<Integer>> lists, int pos, int low) {
        if (pos == lists.size()) return 1;
        long ways = 0;
        for (int value : lists.get(pos)) {
            if (value >= low) ways += place(lists, pos + 1, value);
        }
        return ways;
    }
}
