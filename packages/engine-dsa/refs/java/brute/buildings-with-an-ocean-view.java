import java.util.*;

class Solution {
    public int[] solve(int[] heights) {
        List<Integer> out = new ArrayList<>();
        for (int i = 0; i < heights.length; i++) {
            boolean open = true;
            for (int j = i + 1; j < heights.length; j++) {
                if (heights[j] >= heights[i]) {
                    open = false;
                    break;
                }
            }
            if (open) out.add(i);
        }
        int[] ans = new int[out.size()];
        for (int i = 0; i < ans.length; i++) ans[i] = out.get(i);
        return ans;
    }
}
