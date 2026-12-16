import java.util.*;

class Solution {
    public int solve(int[] boxes, int[] warehouse) {
        int[] b = boxes.clone();
        Arrays.sort(b);
        int room = 0;
        for (int i = b.length - 1; i >= 0 && room < warehouse.length; i--) if (b[i] <= warehouse[room]) room++;
        return room;
    }
}
