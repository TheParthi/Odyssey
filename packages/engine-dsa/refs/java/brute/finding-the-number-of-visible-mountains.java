import java.util.*;

class Solution {
    public int solve(int[][] peaks) {
        int count = 0;
        for (int i = 0; i < peaks.length; i++) {
            boolean hidden = false;
            for (int j = 0; j < peaks.length; j++)
                if (j != i && Math.abs(peaks[i][0] - peaks[j][0]) <= peaks[j][1] - peaks[i][1]) hidden = true;
            if (!hidden) count++;
        }
        return count;
    }
}
