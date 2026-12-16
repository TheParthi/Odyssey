import java.util.*;

class Solution {
    public int solve(int height, int[] positions, String directions) {
        int[] pos = positions.clone();
        int[] dir = new int[pos.length];
        for (int i = 0; i < pos.length; i++) dir[i] = directions.charAt(i) == 'U' ? 1 : -1;
        long area = 0;
        for (int p : pos) area += p;
        long best = area;
        for (long t = 1; t <= 2L * height; t++) {
            for (int i = 0; i < pos.length; i++) {
                if (pos[i] == height && dir[i] == 1) dir[i] = -1;
                else if (pos[i] == 0 && dir[i] == -1) dir[i] = 1;
                pos[i] += dir[i];
                area += dir[i];
            }
            if (area > best) best = area;
        }
        return (int) best;
    }
}
