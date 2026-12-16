import java.util.*;

class Solution {
    public String solve(int[] ns) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < ns.length; i++) {
            if (i > 0) sb.append('\n');
            long multiple = 0;
            for (int k = 1; k <= 10; k++) {
                multiple += ns[i];
                if (k > 1) sb.append(' ');
                sb.append(multiple);
            }
        }
        return sb.toString();
    }
}
