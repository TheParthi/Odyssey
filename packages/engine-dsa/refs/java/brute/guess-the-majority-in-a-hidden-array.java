import java.util.*;

class Solution {
    private int[] hidden;

    private int query(int a, int b, int c, int d) {
        if (!(0 <= a && a < b && b < c && c < d && d < hidden.length)) throw new IllegalArgumentException("query needs 0 <= a < b < c < d < n");
        int ones = hidden[a] + hidden[b] + hidden[c] + hidden[d];
        return ones == 2 ? 0 : (ones == 0 || ones == 4 ? 4 : 2);
    }

    public int solve(int[] nums) {
        hidden = nums;
        int n = nums.length;
        int[] same = new int[n];
        Arrays.fill(same, 1);
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                int[] others = new int[3];
                int t = 0;
                for (int x = 0; x < 5 && t < 3; x++) if (x != i && x != j) others[t++] = x;
                int[] qi = {others[0], others[1], others[2], i};
                int[] qj = {others[0], others[1], others[2], j};
                Arrays.sort(qi);
                Arrays.sort(qj);
                int withI = query(qi[0], qi[1], qi[2], qi[3]);
                int withJ = query(qj[0], qj[1], qj[2], qj[3]);
                if (withI == withJ) {
                    same[i] += 1;
                    same[j] += 1;
                }
            }
        }
        for (int i = 0; i < n; i++) if (same[i] * 2 > n) return i;
        return -1;
    }
}
