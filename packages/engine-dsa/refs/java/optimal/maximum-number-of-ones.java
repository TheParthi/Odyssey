import java.util.*;

class Solution {
    public int solve(int width, int height, int side, int maxOnes) {
        int[] counts = new int[side * side];
        for (int r = 0; r < height; r++)
            for (int c = 0; c < width; c++) counts[(r % side) * side + (c % side)]++;
        Arrays.sort(counts);
        int total = 0;
        for (int k = 0; k < maxOnes; k++) total += counts[counts.length - 1 - k];
        return total;
    }
}
