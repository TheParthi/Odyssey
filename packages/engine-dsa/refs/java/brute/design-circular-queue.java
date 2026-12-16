import java.util.*;

class Solution {
    private final int cap;
    private final int[] items;
    private int size = 0;

    public Solution(int k) {
        cap = k;
        items = new int[k];
    }

    public boolean enqueue(int a1) {
        if (size == cap) return false;
        items[size++] = a1;
        return true;
    }

    public boolean full() {
        return size == cap;
    }

    public int rear() {
        if (size == 0) return -1;
        return items[size - 1];
    }

    public boolean dequeue() {
        if (size == 0) return false;
        for (int i = 0; i + 1 < size; i++) items[i] = items[i + 1];
        size--;
        return true;
    }

    public int front() {
        if (size == 0) return -1;
        return items[0];
    }

    public boolean empty() {
        return size == 0;
    }
}
