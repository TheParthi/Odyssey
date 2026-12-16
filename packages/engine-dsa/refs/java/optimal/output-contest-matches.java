import java.util.*;

class Solution {
    public String solve(int n) {
        String[] teams = new String[n];
        for (int t = 1; t <= n; t++) teams[t - 1] = String.valueOf(t);
        for (int size = n; size > 1; size /= 2)
            for (int i = 0; i < size / 2; i++) teams[i] = "(" + teams[i] + "," + teams[size - 1 - i] + ")";
        return teams[0];
    }
}
