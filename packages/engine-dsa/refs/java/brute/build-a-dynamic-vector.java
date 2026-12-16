import java.util.*;

class Solution {
    public String solve(int[] nums) {
        int[] vec = new int[0];
        for (int x : nums) {
            int[] bigger = new int[vec.length + 1];
            for (int k = 0; k < vec.length; k++) bigger[k] = vec[k];
            bigger[vec.length] = x;
            vec = bigger;
        }
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k < vec.length; k++) { if (k > 0) sb.append(' '); sb.append(vec[k]); }
        return sb.toString();
    }
}
