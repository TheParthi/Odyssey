import java.util.*;

class Solution {
    private int[] a = new int[16];
    private int top = -1;

    public Solution() {
    }

    public void push(int x) {
        if (top + 1 == a.length) a = Arrays.copyOf(a, a.length * 2);
        a[++top] = x;
    }

    public int top() {
        return top < 0 ? -1 : a[top];
    }

    public int pop() {
        return top < 0 ? -1 : a[top--];
    }

    public int size() {
        return top + 1;
    }

    public boolean isEmpty() {
        return top < 0;
    }
}
