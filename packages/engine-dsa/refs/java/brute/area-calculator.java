import java.util.*;

class Solution {
    public int[] solve(int r, int l, int b) {
        long hundredths = 0;
        for (int row = 0; row < r; row++) hundredths += 314L * r;
        long circle = Math.floorDiv(hundredths, 100);
        long rect = 0;
        for (int col = 0; col < b; col++) rect += l;
        return new int[]{(int) circle, (int) rect};
    }
}
