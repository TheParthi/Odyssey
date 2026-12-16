import java.util.*;

class Solution {
    public int solve(int start, int goal) {
        int diff = start ^ goal;
        int flips = 0;
        while (diff != 0) {
            diff &= diff - 1;
            flips++;
        }
        return flips;
    }
}