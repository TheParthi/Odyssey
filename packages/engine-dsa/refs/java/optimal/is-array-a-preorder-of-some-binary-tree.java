import java.util.*;

class Solution {
    public boolean solve(int[][] nodes) {
        int[] stack = new int[nodes.length];
        int top = 0;
        for (int[] nd : nodes) {
            int id = nd[0], parent = nd[1];
            while (top > 0 && stack[top - 1] != parent) top--;
            if (top == 0 && parent != -1) return false;
            stack[top++] = id;
        }
        return true;
    }
}
