import java.util.*;
class Solution {
    public int[][] solve(int n) {
        List<int[]> red = new ArrayList<>();
        red.add(new int[]{1, 1});
        int k = 0;
        for (int i = n; i > 1; i--) {
            if (k == 0) {
                for (int j = 1; j < 2 * i; j += 2) red.add(new int[]{i, j});
            } else if (k == 1) {
                red.add(new int[]{i, 2});
            } else if (k == 2) {
                for (int j = 3; j < 2 * i; j += 2) red.add(new int[]{i, j});
            } else {
                red.add(new int[]{i, 1});
            }
            k = (k + 1) % 4;
        }
        return red.toArray(new int[0][]);
    }
}
