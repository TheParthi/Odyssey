import java.util.*;

class Solution {
    public int solve(int[] height) {
        long water = 0;
        int n = height.length;
        for (int i = 0; i < n; i++) {
            int left = 0;
            for (int j = 0; j <= i; j++) left = Math.max(left, height[j]);
            int right = 0;
            for (int j = i; j < n; j++) right = Math.max(right, height[j]);
            water += Math.min(left, right) - height[i];
        }
        return (int) water;
    }
}
