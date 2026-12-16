import java.util.*;

class Solution {
    public int solve(int[] height) {
        int best = 0;
        for (int i = 0; i < height.length; i++) {
            for (int j = i + 1; j < height.length; j++) {
                int area = Math.min(height[i], height[j]) * (j - i);
                if (area > best) best = area;
            }
        }
        return best;
    }
}
