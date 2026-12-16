import java.util.*;

class Solution {
    private int[] parent;

    private int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    public int[] solve(int rows, int cols, int[][] ops) {
        parent = new int[rows * cols];
        Arrays.fill(parent, -1);
        int[] answer = new int[ops.length];
        int count = 0;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int k = 0; k < ops.length; k++) {
            int r = ops[k][0], c = ops[k][1];
            int id = r * cols + c;
            if (parent[id] == -1) {
                parent[id] = id;
                count++;
                for (int[] d : dirs) {
                    int y = r + d[0], x = c + d[1];
                    if (y < 0 || x < 0 || y >= rows || x >= cols || parent[y * cols + x] == -1) continue;
                    int a = find(id), b = find(y * cols + x);
                    if (a != b) {
                        parent[b] = a;
                        count--;
                    }
                }
            }
            answer[k] = count;
        }
        return answer;
    }
}
