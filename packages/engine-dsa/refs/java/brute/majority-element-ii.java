import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> res = new ArrayList<>();
        for (int x : nums) {
            if (res.contains(x)) continue;
            int count = 0;
            for (int y : nums) if (y == x) count++;
            if (count > nums.length / 3) res.add(x);
        }
        Collections.sort(res);
        return res.stream().mapToInt(Integer::intValue).toArray();
    }
}
