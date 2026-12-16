import java.util.*;

class Solution {
    public int[][] solve(int[][] pairs) {
        List<int[]> result = new ArrayList<>();
        for (int j = 0; j < pairs.length; j++) {
            for (int i = 0; i < j; i++) {
                if (pairs[i][0] == pairs[j][1] && pairs[i][1] == pairs[j][0]) {
                    result.add(pairs[j]);
                    break;
                }
            }
        }
        return result.toArray(new int[0][]);
    }
}
