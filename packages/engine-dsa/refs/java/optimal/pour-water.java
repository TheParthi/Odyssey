import java.util.*;

class Solution {
    public int[] solve(int[] heights, int volume, int k) {
        int[] h = heights.clone();
        for (int drop = 0; drop < volume; drop++) {
            int spot = k, i = k;
            while (i > 0 && h[i - 1] <= h[i]) {
                if (h[i - 1] < h[i]) spot = i - 1;
                i--;
            }
            if (spot == k) {
                i = k;
                while (i < h.length - 1 && h[i + 1] <= h[i]) {
                    if (h[i + 1] < h[i]) spot = i + 1;
                    i++;
                }
            }
            h[spot]++;
        }
        return h;
    }
}
