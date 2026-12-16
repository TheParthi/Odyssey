import java.util.*;

class Solution {
    public int[][] solve(int n) {
        List<int[]> red = new ArrayList<>();
        for (int i = 1; i <= n; i++) {
            int phase = (n - i) % 4;
            for (int j = 1; j <= 2 * i - 1; j++) {
                boolean up = j % 2 == 1;
                boolean pick;
                if (i == 1) pick = true;
                else if (phase == 0) pick = up;
                else if (phase == 1) pick = j == 2;
                else if (phase == 2) pick = up && j >= 3;
                else pick = j == 1;
                if (pick) red.add(new int[] { i, j });
            }
        }
        return red.toArray(new int[0][]);
    }
}
