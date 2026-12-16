import java.util.*;

class Solution {
    public int solve(int[] arrival, int[] departure) {
        int most = 0;
        for (int i = 0; i < arrival.length; i++) {
            int here = 0;
            for (int j = 0; j < arrival.length; j++)
                if (arrival[j] <= arrival[i] && arrival[i] <= departure[j]) here++;
            most = Math.max(most, here);
        }
        return most;
    }
}
