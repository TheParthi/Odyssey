import java.util.*;

class Solution {
    public int solve(int[] boxes, int[] warehouse) {
        int n = warehouse.length;
        int[] left = new int[n], right = new int[n], reach = new int[n];
        left[0] = warehouse[0];
        for (int i = 1; i < n; i++) left[i] = Math.min(left[i - 1], warehouse[i]);
        right[n - 1] = warehouse[n - 1];
        for (int i = n - 2; i >= 0; i--) right[i] = Math.min(right[i + 1], warehouse[i]);
        for (int i = 0; i < n; i++) reach[i] = Math.max(left[i], right[i]);
        Arrays.sort(reach);
        int[] small = boxes.clone();
        Arrays.sort(small);
        int b = 0;
        for (int i = 0; i < n && b < small.length; i++) if (small[b] <= reach[i]) b++;
        return b;
    }
}
