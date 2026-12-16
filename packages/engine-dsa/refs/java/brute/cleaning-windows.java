import java.util.*;

class Solution {
    public int solve(int[] windows, int h) {
        if (windows.length > h) {
            return -1;
        }
        int top = 0;
        for (int v : windows) {
            top = Math.max(top, v);
        }
        for (int k = 1; k < top; k++) {
            long hours = 0;
            for (int v : windows) {
                hours += (v + k - 1) / k;
            }
            if (hours <= h) {
                return k;
            }
        }
        return top;
    }
}
