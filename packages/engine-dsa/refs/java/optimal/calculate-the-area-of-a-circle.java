import java.util.*;

class Solution {
    public double solve(int r) {
        long hundredths = 314L * r * r;
        long tenths = Math.floorDiv(hundredths + 5, 10);
        return tenths / 10.0;
    }
}
