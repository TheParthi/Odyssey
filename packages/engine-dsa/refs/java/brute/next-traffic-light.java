import java.util.*;

class Solution {
    public String solve(int current) {
        String[] names = {"Red", "Yellow", "Green"};
        int[] cycle = {0, 2, 1};
        int pos = 0;
        while (cycle[pos] != current) pos++;
        int next = cycle[(pos + 1) % 3];
        return names[next];
    }
}
