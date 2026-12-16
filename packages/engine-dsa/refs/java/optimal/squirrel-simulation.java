import java.util.*;

class Solution {
    public int solve(int height, int width, int[] tree, int[] squirrel, int[][] nuts) {
        long total = 0, gain = Long.MIN_VALUE;
        for (int[] nut : nuts) {
            long toTree = Math.abs(nut[0] - tree[0]) + Math.abs(nut[1] - tree[1]);
            long toSq = Math.abs(nut[0] - squirrel[0]) + Math.abs(nut[1] - squirrel[1]);
            total += 2 * toTree;
            gain = Math.max(gain, toTree - toSq);
        }
        return (int) (total - gain);
    }
}
