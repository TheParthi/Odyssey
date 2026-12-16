import java.util.*;

class Solution {
    public int[] solve(int[] temperatures) {
        int n = temperatures.length;
        int[] wait = new int[n];
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                if (temperatures[j] > temperatures[i]) { wait[i] = j - i; break; }
            }
        }
        return wait;
    }
}
