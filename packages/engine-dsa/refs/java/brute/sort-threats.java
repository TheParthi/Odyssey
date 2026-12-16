import java.util.*;

class Solution {
    public int[][] solve(int[][] threats) {
        int[][] list = threats.clone();
        for (int i = 0; i < list.length; i++) {
            int best = i;
            for (int j = i + 1; j < list.length; j++) {
                long sj = 2L * list[j][1] + list[j][2];
                long sb = 2L * list[best][1] + list[best][2];
                if (sj > sb || (sj == sb && list[j][0] < list[best][0])) best = j;
            }
            int[] tmp = list[i];
            list[i] = list[best];
            list[best] = tmp;
        }
        return list;
    }
}
