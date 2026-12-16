import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Set<Integer> seen = new HashSet<>();
        List<Integer> out = new ArrayList<>();
        for (int x : nums) if (seen.add(x)) out.add(x);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
