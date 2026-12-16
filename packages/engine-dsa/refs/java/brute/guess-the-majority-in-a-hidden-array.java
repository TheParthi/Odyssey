import java.util.*;

class Solution {
    private int[] hidden;

    private int query(int a, int b, int c, int d) {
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
                int withI = query(others[0], others[1], others[2], i);
                int withJ = query(others[0], others[1], others[2], j);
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
