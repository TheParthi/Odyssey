import java.util.*;

class Solution {
    public int[][] solve(int[][] encoded1, int[][] encoded2) {
        List<int[]> ans = new ArrayList<>();
        int i = 0, j = 0;
        int left1 = encoded1[0][1], left2 = encoded2[0][1];
        while (i < encoded1.length) {
            int take = Math.min(left1, left2);
            int p = encoded1[i][0] * encoded2[j][0];
            if (!ans.isEmpty() && ans.get(ans.size() - 1)[0] == p) ans.get(ans.size() - 1)[1] += take;
            else ans.add(new int[] { p, take });
            left1 -= take;
            left2 -= take;
            if (left1 == 0) {
                i++;
                left1 = i < encoded1.length ? encoded1[i][1] : 0;
            }
            if (left2 == 0) {
                j++;
                left2 = j < encoded2.length ? encoded2[j][1] : 0;
            }
        }
        return ans.toArray(new int[0][]);
    }
}
